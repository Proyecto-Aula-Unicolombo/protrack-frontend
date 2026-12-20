"use client";

import { useCallback, useEffect } from "react";
import Link from "next/link";
import { useLoginForm } from "@/modules/auth/login/hooks/useLoginForm";
import { Form } from "@/modules/shared/form/Form";
import { FormField } from "@/modules/shared/ui/FormField";
import { Input } from "@/modules/shared/ui/Input";
import { Button } from "@/modules/shared/ui/Button";
import type { LoginSchema } from "@/modules/auth/login/schemas/login.schema";
import { useAuthQuery } from "../hooks/useAuthQuery";
import { useAuthStore } from "../store/authStore";
import { getHomeRouteForRole } from "@/modules/auth/components/ProtectRoute";
import { useRouter } from "next/navigation";
import { ROUTES } from "@/modules/shared/constants/routes";
import { toast } from "sonner";

export function LoginForm() {
  const router = useRouter();
  const form = useLoginForm();
  const { isAuthenticated, user, token } = useAuthStore();
  const { loginAsync, isLoggingIn, loginError } = useAuthQuery();

  const {
    register,
    formState: { errors },
  } = form;

  useEffect(() => {
    if (isAuthenticated && token && user) {
      router.replace(getHomeRouteForRole(user.role));
    }
  }, [isAuthenticated, token, user, router]);

  const handleLogin = useCallback(
    async (data: LoginSchema) => {
      try {
        const response = await loginAsync({
          email: data.email,
          password: data.password,
        });
        toast.success(`Bienvenido, ${response.user.name}`);
        router.push(getHomeRouteForRole(response.user.role));
      } catch (error) {
        console.error("Login failed:", error);
      }
    },
    [loginAsync, router]
  );

  return (
    <Form form={form} onSubmit={handleLogin}>
      <FormField label="Correo electrónico" htmlFor="email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          placeholder="usuario@protrack.co"
          autoComplete="email"
          isInvalid={Boolean(errors.email)}
          {...register("email")}
        />
      </FormField>

      <FormField
        label="Contraseña"
        htmlFor="password"
        error={errors.password?.message}
      >
        <Input
          id="password"
          type="password"
          placeholder="Ingresa tu contraseña"
          autoComplete="current-password"
          isInvalid={Boolean(errors.password)}
          {...register("password")}
        />
      </FormField>

      {loginError && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3">
          <p className="text-sm text-red-700">
            Credenciales inválidas. Verifica tu correo y contraseña.
          </p>
        </div>
      )}

      <Button type="submit" className="w-full" disabled={isLoggingIn}>
        {isLoggingIn ? "Iniciando sesión..." : "Iniciar sesión en ProTrack"}
      </Button>

      <div className="pt-4 border-t border-slate-200 text-center">
        <p className="text-xs text-slate-500 mb-2">¿Esperas un paquete?</p>
        <Link
          href={ROUTES.client.tracking}
          className="inline-flex items-center justify-center text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          Rastrear mi paquete con número de guía →
        </Link>
      </div>
    </Form>
  );
}
