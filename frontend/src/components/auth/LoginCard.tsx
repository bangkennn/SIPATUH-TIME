"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowRight,
  ClipboardList,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/lib/axios";
import { cn } from "@/lib/utils";
import {
  loginSchema,
  surveyLoginSchema,
  type LoginFormValues,
} from "@/schemas/auth.schema";
import { loginRequest, loginSurveyRequest } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth.store";
import logoEmblem from "../../../img/Logo.png";
import logoHorizontal from "../../../img/STMIK TIME HORIZONTAL.png";

type LoginMode = "audit" | "survey";

export function LoginCard() {
  const router = useRouter();
  const setSession = useAuthStore((state) => state.setSession);
  const [loginMode, setLoginMode] = React.useState<LoginMode>("audit");
  const [showPassword, setShowPassword] = React.useState(false);

  const activeResolver = React.useMemo(
    () => zodResolver(loginMode === "survey" ? surveyLoginSchema : loginSchema),
    [loginMode]
  );

  const {
    register,
    handleSubmit,
    clearErrors,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: activeResolver,
    defaultValues: {
      identifier: "",
      password: "",
      rememberMe: false,
    },
  });

  const handleModeChange = (mode: LoginMode) => {
    setLoginMode(mode);
    clearErrors();
  };

  const loginMutation = useMutation({
    mutationFn: (values: LoginFormValues) =>
      loginMode === "survey"
        ? loginSurveyRequest(values)
        : loginRequest(values),
    onSuccess: (data) => {
      setSession({
        user: data.user,
        groups: data.groups,
        roles: data.roles,
        activeRole: data.activeRole,
        redirectTo: data.redirectTo,
      });

      const activeRoleInfo = data.roles.find(
        (role) => role.code === data.activeRole
      );

      toast.success(`Selamat datang, ${data.user.fullName}`, {
        description: `Masuk sebagai ${activeRoleInfo?.name ?? data.activeRole}. Mengarahkan ke ${data.redirectTo}...`,
      });

      const safeRedirect = data.redirectTo.startsWith("/")
        ? data.redirectTo
        : "/dashboard";
      router.push(safeRedirect);
      router.refresh();
    },
    onError: (error) => {
      toast.error("Login Gagal", {
        description: getApiErrorMessage(
          error,
          "Periksa kembali NIDN / Nama Pengguna dan kata sandi Anda."
        ),
      });
    },
  });

  const isSubmitting = loginMutation.isPending;

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values);
  };

  const handleForgotPassword = () => {
    toast.info("Bantuan Reset Kata Sandi", {
      description:
        "Silakan hubungi Pengelola SPMI melalui email spmi@stmik-time.ac.id untuk pengaturan ulang kata sandi.",
    });
  };

  const handleFooterInfo = (title: string, description: string) => {
    toast.info(title, { description });
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-[#F3F6FB] px-4 py-8 sm:px-6">
      {/* Ambient subtle radial glow sesuai tampilan referensi */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 h-96 w-96 rounded-full bg-sky-200/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -bottom-32 h-96 w-96 rounded-full bg-indigo-200/35 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-[900px]">
        {/* Main Two-Column Card */}
        <section
          aria-label="Halaman Login Portal SIPATUH"
          className="grid w-full grid-cols-1 overflow-hidden rounded-[20px] border border-slate-200/80 bg-white shadow-[0_20px_50px_-12px_rgba(11,59,130,0.16)] md:grid-cols-12"
        >
          {/* Panel Kiri: Informasi SIPATUH + Watermark Logo */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0A3A82] via-[#093270] to-[#062454] p-7 text-white sm:p-9 md:col-span-5 md:min-h-[520px]">
            {/* Watermark Emblem STMIK TIME */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 bottom-4 h-64 w-64 select-none opacity-[0.13] sm:bottom-6 sm:h-72 sm:w-72"
            >
              <Image
                src={logoEmblem}
                alt=""
                fill
                sizes="288px"
                className="object-contain"
              />
            </div>

            <div className="relative z-10">
              {/* Badge Portal */}
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold tracking-wider text-blue-100 uppercase backdrop-blur-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-300" />
                <span>Portal SIPATUH SPMI</span>
              </div>

              {/* Branding Judul & Deskripsi */}
              <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-white sm:text-[34px]">
                SIPATUH
              </h1>
              <p className="mt-1.5 text-[15px] leading-snug font-semibold text-blue-100 sm:text-base">
                Sistem Informasi Penjaminan Mutu Terpadu dan Holistik
              </p>
              <p className="mt-4 text-xs leading-relaxed text-blue-100/85 sm:text-[13px]">
                Akses gerbang tunggal bagi Auditor, Auditee, Pimpinan, dan
                Pengelola SPMI STMIK TIME untuk pengelolaan standar mutu,
                evaluasi diri, audit mutu internal (AMI), serta tindak lanjut
                peningkatan mutu berkelanjutan.
              </p>
            </div>

            {/* Kotak Bantuan Teknis */}
            <div className="relative z-10 mt-8 flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-xs">
              <Headphones
                className="h-4 w-4 shrink-0 text-sky-300"
                aria-hidden="true"
              />
              <p className="text-[11px] leading-snug text-blue-100/90 sm:text-xs">
                Kendala teknis? Hubungi{" "}
                <a
                  href="mailto:spmi@stmik-time.ac.id"
                  className="font-semibold text-white underline underline-offset-2 transition-colors hover:text-sky-200"
                >
                  spmi@stmik-time.ac.id
                </a>
              </p>
            </div>
          </div>

          {/* Panel Kanan: Form Login */}
          <div className="flex flex-col justify-between bg-white p-7 sm:p-10 md:col-span-7">
            <div>
              {/* Header Logo Horizontal & Badge */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center">
                  <Image
                    src={logoHorizontal}
                    alt="Logo STMIK TIME"
                    priority
                    className="h-8 w-auto object-contain sm:h-9"
                  />
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-100 bg-blue-50/80 px-3 py-1 text-[11px] font-medium text-[#0B3B82]">
                  <ShieldCheck
                    className="h-3.5 w-3.5 text-[#0E4A9E]"
                    aria-hidden="true"
                  />
                  <span>Portal Resmi SIPATUH</span>
                </div>
              </div>

              {/* Judul Form */}
              <div className="mt-6">
                <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                  Masuk ke Akun Anda
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500 sm:text-[13px]">
                  {loginMode === "survey"
                    ? "Gunakan akun portal kampus STMIK TIME untuk mengisi layanan Survey SIPATUH."
                    : "Silakan masukkan kredensial akun Auditor, Auditee, atau Pengelola SPMI untuk mengakses sistem SIPATUH."}
                </p>
              </div>

              {/* Pilihan Mode Login: Audit vs Survey */}
              <div
                role="tablist"
                aria-label="Pilih mode login"
                className="mt-5 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === "audit"}
                  onClick={() => handleModeChange("audit")}
                  className={cn(
                    "flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs transition-all",
                    loginMode === "audit"
                      ? "bg-white font-semibold text-[#0B3B82] shadow-xs"
                      : "font-medium text-slate-500 hover:text-slate-800"
                  )}
                >
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Audit</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={loginMode === "survey"}
                  onClick={() => handleModeChange("survey")}
                  className={cn(
                    "flex cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs transition-all",
                    loginMode === "survey"
                      ? "bg-white font-semibold text-[#0B3B82] shadow-xs"
                      : "font-medium text-slate-500 hover:text-slate-800"
                  )}
                >
                  <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Survey</span>
                </button>
              </div>

              {/* Form React Hook Form + Zod v4 */}
              <form
                onSubmit={handleSubmit(onSubmit)}
                noValidate
                className="mt-5 space-y-4"
              >
                {/* Field Identifier */}
                <div>
                  <label
                    htmlFor="login-identifier"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    {loginMode === "survey"
                      ? "NIM / NIDN / Nama Pengguna Portal"
                      : "NIDN / Nama Pengguna"}
                  </label>
                  <Input
                    id="login-identifier"
                    type="text"
                    autoComplete="username"
                    placeholder={
                      loginMode === "survey"
                        ? "Masukkan akun portal kampus Anda"
                        : "Masukkan NIDN atau Nama Pengguna Anda"
                    }
                    leftIcon={<User className="h-4 w-4" />}
                    hasError={Boolean(errors.identifier)}
                    aria-describedby={
                      errors.identifier ? "login-identifier-error" : undefined
                    }
                    {...register("identifier")}
                  />
                  {errors.identifier ? (
                    <p
                      id="login-identifier-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-600"
                    >
                      {errors.identifier.message}
                    </p>
                  ) : null}
                </div>

                {/* Field Password */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Kata Sandi Akun
                  </label>
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi Anda"
                    leftIcon={<Lock className="h-4 w-4" />}
                    hasError={Boolean(errors.password)}
                    aria-describedby={
                      errors.password ? "login-password-error" : undefined
                    }
                    rightSlot={
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={
                          showPassword
                            ? "Sembunyikan kata sandi"
                            : "Tampilkan kata sandi"
                        }
                        className="cursor-pointer rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B82]/40"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    }
                    {...register("password")}
                  />
                  {errors.password ? (
                    <p
                      id="login-password-error"
                      role="alert"
                      className="mt-1.5 text-xs font-medium text-red-600"
                    >
                      {errors.password.message}
                    </p>
                  ) : null}
                </div>

                {/* Remember Me & Lupa Kata Sandi */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <label
                    htmlFor="login-remember"
                    className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600 select-none"
                  >
                    <input
                      id="login-remember"
                      type="checkbox"
                      className="h-3.5 w-3.5 cursor-pointer rounded border-slate-300 text-[#0B3B82] accent-[#0B3B82] focus:ring-[#0B3B82]"
                      {...register("rememberMe")}
                    />
                    <span>Ingat saya di perangkat ini</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="cursor-pointer text-xs font-semibold text-[#0B3B82] transition-colors hover:text-[#082B61] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B3B82]/40"
                  >
                    Lupa kata sandi?
                  </button>
                </div>

                {/* Tombol Submit */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2
                          className="h-4 w-4 animate-spin"
                          aria-hidden="true"
                        />
                        <span>Memproses...</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {loginMode === "survey"
                            ? "Masuk ke Survey SIPATUH"
                            : "Masuk ke Portal SIPATUH"}
                        </span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        </section>

        {/* Footer Bawah Kartu */}
        <footer className="mt-5 flex w-full flex-col items-center justify-between gap-2 px-1 text-[11px] text-slate-500 sm:flex-row sm:text-xs">
          <p>
            © 2026 SIPATUH • SPMI STMIK TIME. Hak Cipta Dilindungi
            Undang-Undang.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleFooterInfo(
                  "Kebijakan Privasi",
                  "Data kredensial dan dokumen audit SPMI dikelola secara rahasia sesuai kebijakan tata kelola STMIK TIME."
                )
              }
              className="cursor-pointer transition-colors hover:text-slate-800"
            >
              Kebijakan Privasi
            </button>
            <span aria-hidden="true">•</span>
            <button
              type="button"
              onClick={() =>
                handleFooterInfo(
                  "Syarat & Ketentuan",
                  "Penggunaan portal SIPATUH hanya diperuntukkan bagi sivitas akademika, auditor, dan pengelola mutu resmi STMIK TIME."
                )
              }
              className="cursor-pointer transition-colors hover:text-slate-800"
            >
              Syarat &amp; Ketentuan
            </button>
            <span aria-hidden="true">•</span>
            <button
              type="button"
              onClick={() =>
                handleFooterInfo(
                  "Panduan SPMI",
                  "Panduan penggunaan SIPATUH tersedia melalui unit SPMI STMIK TIME (spmi@stmik-time.ac.id)."
                )
              }
              className="cursor-pointer transition-colors hover:text-slate-800"
            >
              Panduan SPMI
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
