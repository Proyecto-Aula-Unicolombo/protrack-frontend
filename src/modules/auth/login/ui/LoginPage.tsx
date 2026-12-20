import { AuthLayout } from "@/modules/auth/components/AuthLayout";
import { LoginForm } from "../components/LoginForm";
import { LoginTitle } from "../components/LoginTitle";

export function LoginPage() {
  return (
    <AuthLayout
      brandName="ProTrack"
      heading={
        <LoginTitle
          title="Bienvenido a ProTrack"
          subtitle="Centro de control logístico, Portal B2B y Operaciones de Última Milla."
        />
      }
    >
      <LoginForm />
    </AuthLayout>
  );
}
